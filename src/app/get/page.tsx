"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bluetooth,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Laptop,
  ShieldCheck,
  Smartphone,
  Wifi,
  XCircle,
} from "lucide-react";
import {
  BLUEFY_APP_STORE_URL,
  CAR_BUDDY_ORIGIN,
  PlatformInfo,
  WEBBLE_APP_STORE_URL,
  detectPlatform,
  getBluefyDeepLink,
} from "@/lib/platform";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const COMPAT_MATRIX = [
  {
    platform: "iOS / iPadOS (Bluefy / WebBLE App)",
    ble: true,
    wifi: true,
    pwa: true,
    note: "Recommended for iPhone & iPad BLE OBD-II scanning",
  },
  {
    platform: "iOS / iPadOS (Chrome & Safari)",
    ble: false,
    wifi: true,
    pwa: true,
    note: "Apple WebKit blocks BLE; use Bluefy app or Wi-Fi OBD Bridge",
  },
  {
    platform: "Android (Chrome / Edge / Brave)",
    ble: true,
    wifi: true,
    pwa: true,
    note: "Full native Web Bluetooth + One-Tap App Install",
  },
  {
    platform: "macOS / Windows / Linux (Chrome / Edge)",
    ble: true,
    wifi: true,
    pwa: true,
    note: "Full Web Bluetooth, USB Web Serial & Desktop App Install",
  },
  {
    platform: "Desktop Safari / Firefox",
    ble: false,
    wifi: true,
    pwa: true,
    note: "Full Dashboard, Garage & Wi-Fi OBD Bridge (use Chrome/Edge for BLE)",
  },
];

export default function GetAppPage() {
  const [platform, setPlatform] = useState<PlatformInfo>(() => detectPlatform());
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [installedNotice, setInstalledNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setPlatform(detectPlatform());
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstalledNotice("Car Buddy has been added to your device.");
      setInstallPrompt(null);
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(`${CAR_BUDDY_ORIGIN}/scan/`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero */}
      <section className="rounded-2xl border border-slate-800 bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-950 p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-mono">
            <Download className="w-3.5 h-3.5" />
            iOS, Android &amp; Desktop Installation Hub
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 tracking-tight">
            Get Car Buddy on iOS, Android &amp; Any Browser
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Detected your device: <strong className="text-emerald-300">{platform.osLabel}</strong> using{" "}
            <strong className="text-slate-100">{platform.browserLabel}</strong>.
            {platform.isIos && !platform.hasBluetooth
              ? " Because Apple WebKit blocks Web Bluetooth inside Chrome & Safari on iOS, install Bluefy below to unlock direct CoreBluetooth OBD-II on iPhone/iPad."
              : " Install Car Buddy as an offline-ready app for instant OBD-II diagnostics anywhere."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {installPrompt && (
            <button
              type="button"
              onClick={() => void handleInstallPwa()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
            >
              <Download className="w-4 h-4" />
              Install Car Buddy App Now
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

      {/* iOS & Android Installation Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* iOS App Card */}
        <section
          className={`rounded-2xl border p-5 sm:p-6 space-y-4 ${
            platform.isIos
              ? "border-emerald-500/50 bg-emerald-950/15"
              : "border-slate-800 bg-slate-900/60"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-sky-400">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-50">
                  iOS App (iPhone &amp; iPad)
                </h2>
                <p className="text-xs text-slate-400">
                  Works with iOS Chrome, Safari &amp; Native BLE OBD-II
                </p>
              </div>
            </div>
            {platform.isIos && (
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-mono uppercase">
                Your Device
              </span>
            )}
          </div>

          <div className="rounded-xl border border-sky-500/30 bg-sky-950/20 p-4 space-y-2.5 text-xs">
            <div className="font-semibold text-sky-200 flex items-center gap-1.5">
              <Bluetooth className="w-4 h-4 text-sky-400" />
              Option 1 (Best for Live Bluetooth OBD-II on iPhone/iPad)
            </div>
            <p className="text-slate-300 leading-relaxed">
              Apple requires Safari and Chrome on iOS to use WebKit, which disables Web Bluetooth. Installing the free <strong>Bluefy</strong> BLE app from the App Store gives Car Buddy full native CoreBluetooth access on iOS:
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href={BLUEFY_APP_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs"
              >
                <Download className="w-3.5 h-3.5" />
                Install Bluefy (App Store)
                <ExternalLink className="w-3 h-3" />
              </a>
              <a
                href={getBluefyDeepLink("/scan/")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
              >
                Open Car Buddy in Bluefy
              </a>
              <button
                type="button"
                onClick={() => void handleCopyUrl()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs border border-slate-700"
              >
                <Copy className="w-3.5 h-3.5" />
                {copied ? "Copied URL" : "Copy URL"}
              </button>
            </div>
            <div className="text-[11px] text-slate-400 pt-1">
              Alternative iOS BLE browser:{" "}
              <a
                href={WEBBLE_APP_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-300 underline"
              >
                WebBLE on App Store
              </a>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2 text-xs">
            <div className="font-semibold text-slate-100">
              Option 2: Add to iPhone Home Screen (Safari / Chrome on iOS)
            </div>
            <ol className="list-decimal list-inside space-y-1 text-slate-300">
              <li>
                Tap the <strong>Share</strong> icon (square with upward arrow) in Safari or Chrome on iOS.
              </li>
              <li>
                Scroll down and tap <strong>Add to Home Screen</strong> → <strong>Add</strong>.
              </li>
              <li>
                Launch <strong>Car Buddy</strong> full-screen offline (connect via{" "}
                <strong>Wi-Fi OBD Bridge</strong> in{" "}
                <Link href="/setup" className="text-emerald-400 underline">
                  Setup
                </Link>{" "}
                or open in Bluefy for Bluetooth).
              </li>
            </ol>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-1.5 text-xs">
            <div className="font-semibold text-slate-100">
              Option 3: Native iOS App Build (Xcode / TestFlight)
            </div>
            <p className="text-slate-400">
              This repository includes <code className="text-emerald-300">capacitor.config.ts</code> for packaging a standalone native iOS app (<code className="text-slate-200">npm run build &amp;&amp; npx cap add ios &amp;&amp; npx cap open ios</code>).
            </p>
          </div>
        </section>

        {/* Android App Card */}
        <section
          className={`rounded-2xl border p-5 sm:p-6 space-y-4 ${
            platform.isAndroid
              ? "border-emerald-500/50 bg-emerald-950/15"
              : "border-slate-800 bg-slate-900/60"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-emerald-400">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-50">
                  Android App (Phones &amp; Tablets)
                </h2>
                <p className="text-xs text-slate-400">
                  Native Web Bluetooth + Offline Home-Screen App
                </p>
              </div>
            </div>
            {platform.isAndroid && (
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[10px] font-mono uppercase">
                Your Device
              </span>
            )}
          </div>

          <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4 space-y-2.5 text-xs">
            <div className="font-semibold text-emerald-200 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Option 1: One-Tap Android App Install (Recommended)
            </div>
            <p className="text-slate-300 leading-relaxed">
              Chrome, Edge, and Brave on Android support <strong>full native Bluetooth Low Energy (BLE 4.0+)</strong> directly inside the installed Car Buddy app — zero Play Store wait and works offline in basement parking.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              {installPrompt ? (
                <button
                  type="button"
                  onClick={() => void handleInstallPwa()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  Install Android App Now
                </button>
              ) : (
                <div className="text-[11px] text-emerald-200/90 bg-slate-950/60 border border-emerald-500/20 rounded-lg px-3 py-2">
                  In Chrome on Android: tap <strong>⋮ Menu</strong> → <strong>Install app</strong> (or <strong>Add to Home screen</strong>).
                </div>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-2 text-xs">
            <div className="font-semibold text-slate-100">
              Android Bluetooth Permission Tip (For &ldquo;my car&rdquo; &amp; OBD-II)
            </div>
            <ul className="list-disc list-inside space-y-1 text-slate-300">
              <li>
                Enable <strong>Bluetooth</strong> AND <strong>Location / Nearby Devices</strong> permission for Chrome on Android 12+.
              </li>
              <li>
                Disconnect your BLE OBD-II adapter from Android System Bluetooth Settings first so it advertises to Car Buddy.
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-1.5 text-xs">
            <div className="font-semibold text-slate-100">
              Option 2: Native Android APK / Play Store Build
            </div>
            <p className="text-slate-400">
              This repository includes <code className="text-emerald-300">capacitor.config.ts</code> to generate a signed Android Studio APK/AAB (<code className="text-slate-200">npm run build &amp;&amp; npx cap add android &amp;&amp; npx cap open android</code>).
            </p>
          </div>
        </section>
      </div>

      {/* Why "my car" Bluetooth might not show up */}
      <section className="rounded-2xl border border-amber-500/35 bg-amber-950/15 p-5 space-y-3">
        <h2 className="text-sm font-bold text-amber-200 flex items-center gap-2">
          <Bluetooth className="w-4 h-4 text-amber-400" />
          Not Seeing &ldquo;my car&rdquo; in Bluetooth? 3 Quick Fixes
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-1">
            <div className="font-semibold text-slate-100">
              1. Disconnect from OS Bluetooth Settings
            </div>
            <p className="text-slate-400 leading-relaxed">
              If your phone is already connected to the Bluetooth device in iOS/Android Settings, BLE peripherals stop advertising and stay hidden from apps. Tap <strong>Disconnect / Forget</strong> in Phone Settings, then pair inside Car Buddy.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-1">
            <div className="font-semibold text-slate-100">
              2. Car Stereo vs. 16-Pin OBD-II Port
            </div>
            <p className="text-slate-400 leading-relaxed">
              Built-in car Bluetooth named &ldquo;my car&rdquo; is usually Classic Audio/Hands-Free (HFP/A2DP) and cannot read ECU sensors. Engine diagnostics require a <strong>BLE 4.0+ ELM327 adapter</strong> plugged into the 16-pin OBD-II port under the steering wheel.
            </p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-1">
            <div className="font-semibold text-slate-100">
              3. Use &ldquo;Find my car&rdquo; Filter or Wi-Fi Bridge
            </div>
            <p className="text-slate-400 leading-relaxed">
              Go to{" "}
              <Link href="/setup" className="text-emerald-400 underline">
                Setup
              </Link>{" "}
              or{" "}
              <Link href="/scan" className="text-emerald-400 underline">
                Scan
              </Link>{" "}
              and try <strong>Find &ldquo;my car&rdquo; (Filtered BLE)</strong> or connect via{" "}
              <strong>Wi-Fi OBD Bridge</strong> (works on Chrome &amp; Safari on iOS).
            </p>
          </div>
        </div>
      </section>

      {/* Full Browser & Platform Compatibility Matrix */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/60 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <Globe className="w-4 h-4 text-emerald-400" />
            All-Platform &amp; All-Browser Compatibility Matrix
          </h2>
          <span className="text-xs text-slate-400 inline-flex items-center gap-1">
            <Laptop className="w-3.5 h-3.5" />
            <Wifi className="w-3.5 h-3.5" />
            iOS • Android • Desktop
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 uppercase text-[11px] border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Platform / Browser</th>
                <th className="px-4 py-3 text-center">Direct BLE</th>
                <th className="px-4 py-3 text-center">Wi-Fi OBD</th>
                <th className="px-4 py-3 text-center">Offline App</th>
                <th className="px-4 py-3">Notes</th>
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
