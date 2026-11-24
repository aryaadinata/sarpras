import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { SarprasProvider } from "@/context/SarprasContext";

export const metadata: Metadata = {
  title: "Sistem Informasi Sarana & Prasarana (Sarpras)",
  description: "Aplikasi Inventarisasi Aset Sekolah, Kartu Inventaris Ruang (KIR) & QR Code Terpadu",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="antialiased text-slate-800 bg-[#eaeaea] font-sans">
        <AuthProvider>
          <SarprasProvider>
            {children}
          </SarprasProvider>
        </AuthProvider>
      </body>
    </html>
  );
}

