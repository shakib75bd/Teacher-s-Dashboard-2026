import type { Metadata, Viewport } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";

export const metadata: Metadata = {
  title: "Teacher's Dashboard",
  description: "Class management, attendance tracking, and scheduling for teachers",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Teacher's Dashboard",
  },
};

export const viewport: Viewport = {
  themeColor: "#374151",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
        <body className="antialiased" style={{ backgroundColor: "#f9fafb", color: "#111827" }}>
        <Navbar />
        <main className="pt-14 pb-16 min-h-screen">{children}</main>
      </body>
    </html>
  );
}
