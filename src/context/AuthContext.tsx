"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

export interface AuthUser {
  id?: number | string;
  name?: string;
  username?: string;
  role?: string;
  photo?: string;
  allowed_modules?: string[];
  [key: string]: any;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  role: string;
  isSuperadmin: boolean;
  hasAccess: boolean;
  isLoading: boolean;
  login: (token: string, user: AuthUser) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function parseJwt(token: string): any {
  try {
    const base64Url = token.split(".")[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    try {
      let queryToken: string | null = null;
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const urlToken = params.get("token");
        if (urlToken) {
          queryToken = urlToken;
          try {
            localStorage.setItem("sarpras_token", urlToken);
            localStorage.setItem("siak_jwt_token", urlToken);
            const newUrl = window.location.pathname;
            window.history.replaceState({}, document.title, newUrl);
          } catch {}
        }
      }

      const storedToken =
        localStorage.getItem("sarpras_token") ||
        localStorage.getItem("siak_jwt_token") ||
        localStorage.getItem("siak_token");

      const cookies =
        typeof document !== "undefined"
          ? document.cookie.split(";").reduce((acc, c) => {
              const [k, v] = c.trim().split("=");
              if (k && v) acc[k] = decodeURIComponent(v);
              return acc;
            }, {} as Record<string, string>)
          : {};
      const cookieToken = cookies["sarpras_token"] || cookies["siak_token"];

      const activeToken = queryToken || storedToken || cookieToken;

      if (activeToken) {
        const parsed = parseJwt(activeToken);
        if (!parsed || (parsed.exp && Date.now() >= parsed.exp * 1000)) {
          localStorage.removeItem("sarpras_token");
          setToken(null);
          setUser(null);
        } else {
          setToken(activeToken);
          setUser(parsed);
          try {
            localStorage.setItem("sarpras_token", activeToken);
            document.cookie = `sarpras_token=${activeToken}; path=/; max-age=86400; SameSite=Lax`;
          } catch {}
          setIsLoading(false);
          return;
        }
      }

      // Jika berada di halaman publik scan QR (/scan/...), izinkan akses tanpa login
      if (typeof window !== "undefined" && window.location.pathname.startsWith("/scan")) {
        setIsLoading(false);
        return;
      }

      // Jika tidak ada token sesi yang valid, kosongkan user dan arahkan ke login SSO
      setToken(null);
      setUser(null);
      if (typeof window !== "undefined") {
        window.location.replace("http://localhost:3000/login?redirect=sarpras");
        return;
      }
    } catch {
      if (typeof window !== "undefined" && window.location.pathname.startsWith("/scan")) {
        setIsLoading(false);
        return;
      }
      setToken(null);
      setUser(null);
      if (typeof window !== "undefined") {
        window.location.replace("http://localhost:3000/login?redirect=sarpras");
        return;
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = useCallback((newToken: string, newUser: AuthUser) => {
    setToken(newToken);
    setUser(newUser);
    try {
      localStorage.setItem("sarpras_token", newToken);
      localStorage.setItem("siak_jwt_token", newToken);
      document.cookie = `sarpras_token=${newToken}; path=/; max-age=86400; SameSite=Lax`;
    } catch {}
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    try {
      localStorage.removeItem("sarpras_token");
      localStorage.removeItem("siak_jwt_token");
      localStorage.removeItem("siak_token");
      localStorage.clear();
      document.cookie = "sarpras_token=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT";
      document.cookie = "siak_token=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT";
      document.cookie = "siak_role=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT";
    } catch {}
    window.location.href = "http://localhost:3000/logout";
  }, []);

  const role = user?.role?.toLowerCase() || "";
  const isSuperadmin = Boolean(
    user &&
      (role === "superadmin" ||
        user.username === "administrator" ||
        user.username === "admin" ||
        user.identifier === "administrator" ||
        user.identifier === "admin")
  );
  const allowedModules = user?.allowed_modules || [];
  const hasAccess = Boolean(
    user &&
      (isSuperadmin ||
        allowedModules.length === 0 ||
        allowedModules.includes("sarpras") ||
        allowedModules.includes("siak"))
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        role,
        isSuperadmin,
        hasAccess,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

