import type { Metadata } from "next";
import "./globals.css";
import { AppProviders } from "@/components/shared/AppProviders";

export const metadata: Metadata = {
  title: "KelompokKu — Pengumpulan & Pelacakan Tugas Kelompok",
  description:
    "Sistem pengumpulan dan pelacakan tugas kelompok mahasiswa dengan visibilitas progres, PIC, kendala, dan deadline.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full bg-[var(--bg)] text-[var(--on-surface)] antialiased">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
