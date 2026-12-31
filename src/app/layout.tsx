import type { Metadata, Viewport } from "next";
import "./globals.css";
import { CarBuddyProvider } from "@/context/CarBuddyContext";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  title: "Car Buddy - OBD-II Vehicle Diagnostics & Telemetry",
  description:
    "Connect directly to your car via Bluetooth Low Energy (BLE) OBD-II, USB Serial, or Wi-Fi OBD Bridge to score every subsystem and plan repairs.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Car Buddy",
  },
};

export const viewport: Viewport = {
  themeColor: "#020617",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-slate-950 text-slate-100 font-sans">
        <CarBuddyProvider>
          <AppShell>{children}</AppShell>
        </CarBuddyProvider>
      </body>
    </html>
  );
}
