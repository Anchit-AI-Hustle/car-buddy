"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Download, Laptop, Smartphone } from "lucide-react";
import { PlatformInfo, detectPlatform } from "@/lib/platform";

const APK_DOWNLOAD_URL = "/downloads/car-buddy.apk";
const IPA_RELEASE_URL =
  "https://github.com/Anchit-AI-Hustle/car-buddy/releases/latest/download/car-buddy-ios-unsigned.ipa";

export default function GetAppPage() {
  const [platform, setPlatform] = useState<PlatformInfo>(() => detectPlatform());
  const [isInAppBrowser, setIsInAppBrowser] = useState(false);

  useEffect(() => {
    setPlatform(detectPlatform());
    const ua = navigator.userAgent || "";
    setIsInAppBrowser(
      /FBAN|FBAV|Instagram|WhatsApp|Line\/|GSA\/|Snapchat|Twitter|LinkedInApp/i.test(
        ua
      )
    );
  }, []);

  const androidCard = (
    <section
      key="android"
      className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4"
    >
      <div className="space-y-1">
        <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-emerald-400">
          The easy way
        </span>
        <h2 className="text-xl font-bold text-slate-50 flex items-center gap-2">
          <Smartphone className="w-5 h-5 text-emerald-400" />
          Android phone
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          Download the Car Buddy app and install it. It gets its own icon and
          opens full screen. Works on Android 7 and newer.
        </p>
      </div>

      <div>
        <a
          href={APK_DOWNLOAD_URL}
          download="car-buddy.apk"
          type="application/vnd.android.package-archive"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/20 transition-colors"
        >
          <Download className="w-4 h-4" />
          Download the Android app
        </a>
      </div>

      <ol className="list-decimal list-inside space-y-2 text-sm text-slate-300 pt-1">
        <li>
          Tap <strong className="text-slate-100">Download the Android app</strong>, then open{" "}
          <strong className="text-slate-100">car-buddy.apk</strong> when it finishes
        </li>
        <li>
          If Android asks, tap <strong className="text-slate-100">Settings</strong> and turn on{" "}
          <strong className="text-slate-100">Allow from this source</strong>, then go back
        </li>
        <li>
          Tap <strong className="text-slate-100">Install</strong>, then{" "}
          <strong className="text-slate-100">Open</strong>
        </li>
      </ol>

      <p className="text-xs text-slate-400 leading-relaxed">
        Android asks once because Car Buddy is not in the Play Store yet. The app
        opens the same Car Buddy as this website, and updates itself with it.
      </p>
      <p className="text-xs text-slate-400">
        Or add it from Chrome:{" "}
        <Link href="/" className="text-emerald-400 font-semibold underline">
          open Car Buddy in Chrome
        </Link>
        , tap the <strong className="text-slate-200">⋮ menu</strong>, then{" "}
        <strong className="text-slate-200">Install app</strong>.
      </p>
    </section>
  );

  const iosCard = (
    <section
      key="ios"
      className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4"
    >
      <div className="space-y-1">
        <span className="inline-block text-[11px] font-bold uppercase tracking-widest text-emerald-400">
          The easy way
        </span>
        <h2 className="text-xl font-bold text-slate-50 flex items-center gap-2">
          <Smartphone className="w-5 h-5 text-sky-400" />
          iPhone and iPad
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          Install Car Buddy straight from this page. It gets its own icon on your
          Home Screen and opens full screen. No App Store needed.
        </p>
      </div>

      {platform.isChromeOnIos && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 space-y-1">
          <div className="font-semibold text-amber-100">
            Open in Safari to install the iPhone profile
          </div>
          <p>
            Chrome on iPhone downloads <code className="text-amber-100">.mobileconfig</code> as a plain file instead of opening iOS Settings. Open{" "}
            <strong className="text-amber-100">car-buddy.anchit-tandon.com/get</strong> in <strong>Safari</strong>, then tap <strong>Install the iPhone app</strong>.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <a
          href="/install/car-buddy.mobileconfig?v=2"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-lg shadow-emerald-500/20 transition-colors"
        >
          <Download className="w-4 h-4" />
          Install the iPhone app
        </a>
        <a
          href={IPA_RELEASE_URL}
          download="car-buddy-ios-unsigned.ipa"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs border border-slate-700"
        >
          Download unsigned .ipa
        </a>
      </div>

      <ol className="list-decimal list-inside space-y-2 text-sm text-slate-300 pt-1">
        <li>
          Open this page in <strong className="text-slate-100">Safari</strong>, tap{" "}
          <strong className="text-slate-100">Install the iPhone app</strong>, then{" "}
          <strong className="text-slate-100">Allow</strong>
        </li>
        <li>
          Open <strong className="text-slate-100">Settings</strong> and tap{" "}
          <strong className="text-slate-100">Profile Downloaded</strong> near the top
        </li>
        <li>
          Tap <strong className="text-slate-100">Install</strong>, enter your passcode, and tap{" "}
          <strong className="text-slate-100">Install</strong> again
        </li>
        <li>
          <strong className="text-slate-100">Car Buddy</strong> is on your Home Screen. Tap it to open
        </li>
      </ol>

      <p className="text-xs text-slate-400 leading-relaxed">
        iPhone will say the profile is <strong className="text-slate-200">not signed</strong>. That is expected,
        because Car Buddy is not in the App Store yet. You can remove it any time
        in Settings → General → VPN &amp; Device Management.
      </p>
      <p className="text-xs text-slate-400">
        Or add it yourself:{" "}
        <Link href="/" className="text-emerald-400 font-semibold underline">
          open Car Buddy in Safari
        </Link>
        , tap <strong className="text-slate-200">Share</strong>, then{" "}
        <strong className="text-slate-200">Add to Home Screen</strong>.
      </p>

      {isInAppBrowser && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          This page is open inside another app. Tap <strong>•••</strong> and
          choose <strong>Open in Safari</strong> first: only Safari can install
          Car Buddy on your iPhone.
        </div>
      )}
    </section>
  );

  return (
    <div className="max-w-2xl mx-auto space-y-5 py-2">
      <section className="space-y-2 pb-2">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-50 tracking-tight">
          Put Car Buddy on your phone.
        </h1>
        <p className="text-sm text-slate-300 leading-relaxed">
          Download the app for Android or iPhone and install it in under a
          minute. Its own icon, full screen, and it keeps itself up to date. No
          store needed.
        </p>
      </section>

      {/* Surface matching platform first, just like Parwah /get */}
      {platform.isIos ? (
        <>
          {iosCard}
          {androidCard}
        </>
      ) : (
        <>
          {androidCard}
          {iosCard}
        </>
      )}

      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-2">
        <h2 className="text-lg font-bold text-slate-50 flex items-center gap-2">
          <Laptop className="w-5 h-5 text-emerald-400" />
          Laptop or computer
        </h2>
        <p className="text-sm text-slate-300 leading-relaxed">
          Just open{" "}
          <Link href="/" className="text-emerald-400 underline font-semibold">
            car-buddy.anchit-tandon.com
          </Link>
          . You get the full app with a sidebar. In Chrome or Edge you can also
          tap the install icon in the address bar.
        </p>
      </section>

      <p className="text-xs text-slate-500 leading-relaxed px-1">
        Car Buddy is not in the Play Store or App Store yet, so it installs
        straight from this page. Both apps open the same Car Buddy as this
        website, always the newest version.
      </p>
    </div>
  );
}
