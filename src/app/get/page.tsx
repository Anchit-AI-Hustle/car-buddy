"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bluetooth,
  CheckCircle2,
  Download,
  ExternalLink,
  Globe,
  Laptop,
  Share,
  ShieldCheck,
  Smartphone,
  Wifi,
  XCircle,
} from "lucide-react";
import {
  BLUEFY_APP_STORE_URL,
  PlatformInfo,
  detectPlatform,
  getBluefyDeepLink,
} from "@/lib/platform";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const GITHUB_RELEASES_URL =
  "https://github.com/Anchit-AI-Hustle/car-buddy/actions/workflows/build-mobile-apps.yml";

const COMPAT_MATRIX = [
  {
    platform: "Car Buddy iOS App (iPhone & iPad)",
    ble: true,
    wifi: true,
    offline: true,
    note: "Install via iOS Profile / Home Screen (Wi-Fi OBD) or Capacitor/Bluefy for CoreBluetooth",
  },
  {
    platform: "Car Buddy Android App (Chrome / Edge / Brave)",
    ble: true,
    wifi: true,
    offline: true,
    note: "One-Tap Android App Install with full native BLE 4.0+ OBD-II & offline support",
  },
  {
    platform: "Desktop App (macOS / Windows / Linux)",
    ble: true,
    wifi: true,
    offline: true,
    note: "One-Tap Desktop App Install with Web Bluetooth & USB Serial support",
  },
  {
    platform: "Chrome & Safari on iOS (In-Browser)",
    ble: false,
    wifi: true,
    offline: true,
    note: "Full Dashboard, Garage, History & Wi-Fi OBD Bridge (Apple WebKit blocks browser BLE)",
  },
];

export default function GetAppPage() {
  const [platform, setPlatform] = useState<PlatformInfo>(() => detectPlatform());
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installedNotice, setInstalledNotice] = useState<string | null>(null);
  const [showAndroidManual, setShowAndroidManual] = useState(false);

  useEffect(() => {
    setPlatform(detectPlatform());
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstallCarBuddy = async () => {
    if (!installPrompt) {
      setShowAndroidManual(true);
      return;
    }
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstalledNotice("Car Buddy has been installed on your device.");
      setInstallPrompt(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section className="rounded-2xl border border-slate-800 bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-950 p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono">
            <Download className="w-3.5 h-3.5" />
            Official Car Buddy App Downloads
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 tracking-tight">
            Install Car Buddy for iOS &amp; Android
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Install the <strong>Car Buddy</strong> app directly on your{" "}
            <strong className="text-emerald-300">iPhone, iPad, Android, or Desktop</strong>{" "}
            for full-screen offline OBD-II diagnostics, live telemetry, and garage history.
            Detected: <span className="font-mono text-slate-200">{platform.osLabel} ({platform.browserLabel})</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {platform.isIos ? (
            <a
              href="/downloads/CarBuddy-iOS.mobileconfig"
              download="CarBuddy-iOS.mobileconfig"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
            >
              <Download className="w-4 h-4" />
              Install Car Buddy for iOS
            </a>
          ) : (
            <button
              type="button"
              onClick={() => void handleInstallCarBuddy()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
            >
              <Download className="w-4 h-4" />
              Install Car Buddy App
            </button>
          )}
          <Link
            href="/scan"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs border border-slate-700"
          >
            Open Scanner
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {installedNotice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          {installedNotice}
        </div>
      )}

      {/* Car Buddy iOS & Android App Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Car Buddy for iOS */}
        <section
          className={`rounded-2xl border p-5 sm:p-6 space-y-4 ${
            platform.isIos
              ? "border-emerald-500/50 bg-emerald-950/15"
              : "border-slate-800 bg-slate-900/60"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-50">
                  Car Buddy for iOS (iPhone &amp; iPad)
                </h2>
                <p className="text-xs text-slate-400">
                  Direct iOS App Install • Full-Screen • Offline Ready
                </p>
              </div>
            </div>
            {platform.isIos && (
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-mono uppercase">
                Your Device
              </span>
            )}
          </div>

          <div className="rounded-xl border border-emerald-500/30 bg-slate-950/70 p-4 space-y-3 text-xs">
            <div className="font-semibold text-emerald-200 flex items-center gap-1.5">
              <Download className="w-4 h-4 text-emerald-400" />
              Direct Install: Car Buddy iOS App Profile
            </div>
            <p className="text-slate-300 leading-relaxed">
              Download the signed <strong>Car Buddy iOS Profile</strong> to install the full-screen <strong>Car Buddy</strong> app directly onto your iPhone or iPad Home Screen:
            </p>
            <div className="flex flex-wrap gap-2">
              <a
                href="/downloads/CarBuddy-iOS.mobileconfig"
                download="CarBuddy-iOS.mobileconfig"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
              >
                <Download className="w-3.5 h-3.5" />
                Download Car Buddy for iOS (.mobileconfig)
              </a>
              <a
                href={GITHUB_RELEASES_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs border border-slate-700"
              >
                Native iOS Build (Xcode)
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <ol className="list-decimal list-inside space-y-1 text-[11px] text-slate-400 pt-1">
              <li>Tap <strong>Download Car Buddy for iOS</strong> above and tap <strong>Allow</strong>.</li>
              <li>Open iPhone <strong>Settings → Profile Downloaded → Install</strong>.</li>
              <li><strong>Car Buddy</strong> appears on your Home Screen immediately.</li>
            </ol>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2 text-xs">
            <div className="font-semibold text-slate-100 flex items-center gap-1.5">
              <Share className="w-3.5 h-3.5 text-emerald-400" />
              Or Add Directly from Safari / Chrome on iOS
            </div>
            <p className="text-slate-400 leading-relaxed">
              Tap the browser <strong>Share</strong> button → <strong>Add to Home Screen</strong> → <strong>Add</strong> to install Car Buddy in 2 taps.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800/80 bg-slate-950/40 p-3.5 text-[11px] text-slate-400 space-y-1.5">
            <div className="font-semibold text-slate-300 flex items-center gap-1.5">
              <Bluetooth className="w-3.5 h-3.5 text-sky-400" />
              iOS Bluetooth OBD-II Note
            </div>
            <p>
              Apple WebKit disables Web Bluetooth in Safari and Chrome on iOS. Inside the Car Buddy iOS app, use the{" "}
              <Link href="/setup" className="text-emerald-400 underline">
                Wi-Fi OBD Bridge
              </Link>
              , or launch Car Buddy via{" "}
              <a
                href={getBluefyDeepLink("/scan/")}
                className="text-sky-300 underline"
              >
                Bluefy
              </a>{" "}
              (
              <a
                href={BLUEFY_APP_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-300 underline"
              >
                App Store
              </a>
              ) for direct CoreBluetooth GATT until the native Xcode build is installed.
            </p>
          </div>
        </section>

        {/* Car Buddy for Android */}
        <section
          className={`rounded-2xl border p-5 sm:p-6 space-y-4 ${
            platform.isAndroid
              ? "border-emerald-500/50 bg-emerald-950/15"
              : "border-slate-800 bg-slate-900/60"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-50">
                  Car Buddy for Android
                </h2>
                <p className="text-xs text-slate-400">
                  One-Tap Install • Native BLE 4.0+ OBD-II • Offline Ready
                </p>
              </div>
            </div>
            {platform.isAndroid && (
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-mono uppercase">
                Your Device
              </span>
            )}
          </div>

          <div className="rounded-xl border border-emerald-500/30 bg-slate-950/70 p-4 space-y-3 text-xs">
            <div className="font-semibold text-emerald-200 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Direct Install: Car Buddy Android App
            </div>
            <p className="text-slate-300 leading-relaxed">
              Installs the full <strong>Car Buddy</strong> app into your Android app drawer with native <strong>Bluetooth Low Energy (BLE 4.0+)</strong> OBD-II access and full offline caching for basement parking:
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleInstallCarBuddy()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
              >
                <Download className="w-3.5 h-3.5" />
                Install Car Buddy for Android
              </button>
              <a
                href={GITHUB_RELEASES_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs border border-slate-700"
              >
                Android APK Build (GitHub)
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            {(showAndroidManual || !installPrompt) && (
              <div className="text-[11px] text-slate-300 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2">
                In Chrome, Edge, or Brave on Android: tap <strong>⋮ Menu</strong> → <strong>Install app</strong> (or <strong>Add to Home screen</strong>) to install Car Buddy immediately.
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2 text-xs">
            <div className="font-semibold text-slate-100">
              Android Bluetooth Setup (For &ldquo;my car&rdquo; &amp; OBD-II)
            </div>
            <ul className="list-disc list-inside space-y-1 text-slate-400">
              <li>
                Allow <strong>Bluetooth / Nearby Devices</strong> permission when prompted.
              </li>
              <li>
                Disconnect your BLE OBD-II adapter in Android System Bluetooth Settings first so it advertises to Car Buddy.
              </li>
            </ul>
          </div>
        </section>
      </div>

      {/* Compatibility Matrix */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <Globe className="w-4 h-4 text-emerald-400" />
            Car Buddy Platform &amp; Browser Compatibility
          </h2>
          <span className="text-xs text-slate-400 inline-flex items-center gap-1.5">
            <Laptop className="w-3.5 h-3.5" />
            <Wifi className="w-3.5 h-3.5" />
            iOS • Android • Desktop
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase text-[11px] border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Car Buddy App / Browser</th>
                <th className="px-4 py-3 text-center">BLE OBD</th>
                <th className="px-4 py-3 text-center">Wi-Fi OBD</th>
                <th className="px-4 py-3 text-center">Offline App</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {COMPAT_MATRIX.map((row) => (
                <tr key={row.platform} className="hover:bg-slate-800/30">
                  <td className="px-4 py-3 font-medium text-slate-200">
                    {row.platform}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {row.ble ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 inline" />
                    ) : (
                      <XCircle className="w-4 h-4 text-amber-400 inline" />
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 inline" />
                  </td>
                  <td className="px-4 py-3 text-center">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 inline" />
                  </td>
                  <td className="px-4 py-3 text-slate-400">{row.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
